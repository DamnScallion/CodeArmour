export type VulnerabilityType = {
  functionName: string;
  line: number;
  title: string;
  description: string;
  cweId?: string;
  generatedDesc?: string;
};

export type VulnerableFileType = {
  name: string;
  vulnerabilities: VulnerabilityType[];
} | undefined;
