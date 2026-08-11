export function buildPoCloudEvent(opts?: {
  id?: string;
  lineCount?: number;
}): Record<string, unknown> {
  const lineCount = opts?.lineCount ?? 2;
  const lines = Array.from({ length: lineCount }, (_, i) => ({
    item: `PWR-${String(184 + i).padStart(5, "0")}`,
    prNumber: String(3000082013 + i),
    prLine: String((i + 1) * 10),
    prQuantity: 40 + i * 5,
    prExpectedReceiptDate: "20261015",
  }));

  return {
    specversion: "1.0",
    type: "com.company.pr.ReadyForNetSuite",
    source: "SAP",
    id: opts?.id ?? `3000082013-${Date.now()}`,
    time: new Date().toISOString(),
    datacontenttype: "application/json",
    data: {
      poRequestor: "considine@arista.com",
      poPlant: "USZ4",
      poStorageLocation: "1000",
      poDate: "20260713",
      poVendor: "VEND-3412",
      poLines: lines,
    },
  };
}
