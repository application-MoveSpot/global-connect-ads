import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { EmailLegalLine } from "./_base";
import type { TemplateEntry } from "./registry";

interface Props {
  campaignName?: string;
  penaltyEur?: string;
  cancelledAt?: string;
}

const Email = ({
  campaignName = "votre campagne",
  penaltyEur = "0,00",
  cancelledAt = "",
}: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Résiliation confirmée — {campaignName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MoveSpot</Text>
        <Heading style={h1}>Résiliation confirmée</Heading>
        <Text style={text}>
          Votre demande de résiliation pour <strong>{campaignName}</strong> a été traitée.
          {cancelledAt ? ` La campagne est clôturée depuis le ${cancelledAt}.` : ""}
        </Text>
        <Section style={card}>
          <Text style={row}>
            Campagne : <strong>{campaignName}</strong>
          </Text>
          <Text style={row}>
            Pénalité réglée : <strong>{penaltyEur} €</strong>
          </Text>
          {cancelledAt ? (
            <Text style={row}>
              Date de résiliation : <strong>{cancelledAt}</strong>
            </Text>
          ) : null}
        </Section>
        <Text style={text}>
          Le reçu de paiement Stripe vous a été envoyé séparément. Conservez-le pour votre
          comptabilité.
        </Text>
        <Button style={button} href="https://move-spot.com/annonceur">
          Accéder à mon espace annonceur
        </Button>
        <Hr style={hr} />
        <Text style={footer}>
          MoveSpot — publicité mobile sur véhicules · Pour toute question :{" "}
          <a href="mailto:support@move-spot.com" style={link}>
            support@move-spot.com
          </a>
        </Text>
        <EmailLegalLine />
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: Email,
  subject: (data: Record<string, unknown>) =>
    `✅ Résiliation confirmée — ${data.campaignName ?? "votre campagne"}`,
  displayName: "Confirmation résiliation campagne",
  previewData: {
    campaignName: "Campagne printemps Guadeloupe",
    penaltyEur: "312,50",
    cancelledAt: "13/12/2026",
  },
} satisfies TemplateEntry;

const main = { backgroundColor: "#ffffff", fontFamily: "Helvetica, Arial, sans-serif" };
const container = { padding: "28px 24px", maxWidth: "560px" };
const brand = {
  fontSize: "13px",
  letterSpacing: "3px",
  textTransform: "uppercase" as const,
  color: "#6b7280",
  margin: "0 0 12px",
};
const h1 = { fontSize: "24px", lineHeight: "1.3", color: "#111827", margin: "0 0 16px" };
const text = { fontSize: "15px", lineHeight: "1.6", color: "#374151" };
const card = {
  backgroundColor: "#f0fdf4",
  borderRadius: "12px",
  padding: "16px 18px",
  margin: "20px 0",
  borderLeft: "4px solid #22c55e",
};
const row = { fontSize: "14px", lineHeight: "1.5", color: "#111827", margin: "4px 0" };
const button = {
  backgroundColor: "#111827",
  color: "#ffffff",
  borderRadius: "10px",
  padding: "12px 20px",
  fontSize: "15px",
  fontWeight: 600,
  textDecoration: "none",
  display: "inline-block",
  marginTop: "8px",
};
const link = { color: "#1d4ed8", textDecoration: "underline" };
const hr = { borderColor: "#e5e7eb", margin: "28px 0 16px" };
const footer = { fontSize: "12px", lineHeight: "1.5", color: "#6b7280" };
