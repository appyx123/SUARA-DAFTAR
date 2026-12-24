import type { TriageTicket } from "./types";

/**
 * Pemetaan konseptual ringkasan pendaftaran SUARA-DAFTAR ke format HL7-FHIR R4
 * untuk kesiapan integrasi SIMPUS & SATUSEHAT pada tahap lanjutan (Bab 3.6 esai).
 */
export function buildFhirBundlePreview(ticket: TriageTicket) {
  const encounterClass =
    ticket.priority === "S"
      ? {
          system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
          code: "EMER",
          display: "emergency",
        }
      : {
          system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
          code: "AMB",
          display: "ambulatory",
        };

  return {
    resourceType: "Bundle",
    type: "collection",
    meta: {
      profile: [
        "https://fhir.kemkes.go.id/r4/StructureDefinition/Bundle-SuaraDaftar-Concept",
      ],
      tag: [
        {
          system: "urn:suara-daftar:prototype",
          code: "concept-preview",
          display: "Pratinjau Konseptual HL7-FHIR (Belum Terhubung SATUSEHAT)",
        },
      ],
    },
    timestamp: ticket.createdAt,
    entry: [
      {
        resource: {
          resourceType: "Patient",
          identifier: [
            {
              system: "urn:suara-daftar:card-code",
              value: ticket.cardCode,
            },
          ],
          name: [{ text: ticket.patientInitials }],
          extension: [
            {
              url: "urn:suara-daftar:accessibility-profile",
              valueString: ticket.profile,
            },
          ],
        },
      },
      {
        resource: {
          resourceType: "Encounter",
          status: ticket.status === "Dipanggil" ? "in-progress" : "arrived",
          class: encounterClass,
          priority: {
            text: ticket.priority,
          },
          serviceType: {
            text: ticket.poli,
          },
          identifier: [
            {
              system: "urn:suara-daftar:queue-code",
              value: ticket.code,
            },
          ],
        },
      },
      {
        resource: {
          resourceType: "Observation",
          status: "preliminary",
          code: {
            text: "Keluhan Utama (Transkripsi Suara & Ekstraksi Leksikon)",
          },
          valueString: ticket.transcript,
          note: [
            {
              text: `Terdeteksi: ${ticket.keywords.join(", ")} | Bahasa: ${ticket.detectedLanguages.join("/")} | Keyakinan: ${Math.round(ticket.confidence * 100)}%`,
            },
          ],
        },
      },
      ...(ticket.priority === "S"
        ? [
            {
              resource: {
                resourceType: "Flag",
                status: "active",
                category: [{ text: "clinical-red-flag" }],
                code: {
                  text: ticket.keywords.join("; "),
                },
              },
            },
          ]
        : []),
    ],
  };
}
