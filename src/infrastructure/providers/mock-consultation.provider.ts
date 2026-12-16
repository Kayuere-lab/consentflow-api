interface ConsultationProviderInput {
  cpf: string;
  phone: string;
  externalReference: string;
}

export type ConsultationProviderResult = {
  provider: "mock";
  outcome: "SUCCESS";
  externalReference: string;
  processedAt: string;
  message: string;
}

export class MockConsultationProvider {
  async consult(
    input: ConsultationProviderInput
  ): Promise<ConsultationProviderResult> {
    return {
      provider: "mock",
      outcome: "SUCCESS",
      externalReference: input.externalReference,
      processedAt: new Date().toISOString(),
      message: "Consulta processada pelo provedor simulado.",
    };
  }
}

export const consultationProvider = new MockConsultationProvider();